-- ============================================================================
-- Seva Mitra — Street Vendor Registry & Category Alignment Migration
-- Safe, Additive & Idempotent (preserves all existing users, vendors & 14 categories)
-- Run in Supabase Dashboard -> SQL Editor when convenient.
-- ============================================================================

-- 1. Add explicit listing group to categories ('street_vendor' vs 'service_provider')
alter table public.categories
  add column if not exists category_group text not null default 'service_provider'
  check (category_group in ('street_vendor', 'service_provider'));

-- 2. Add explicit vendor_type to vendors ('street_vendor' vs 'service_provider')
alter table public.vendors
  add column if not exists vendor_type text not null default 'street_vendor'
  check (vendor_type in ('street_vendor', 'service_provider'));

-- Backfill existing service-provider categories accurately
update public.categories
set category_group = 'street_vendor'
where slug in (
  'fruits-vegetables',
  'street-food-beverages',
  'flowers-puja',
  'street-garments-goods',
  'home-decor-handicrafts'
);

-- Backfill existing vendors whose primary category is a repair/trade service
update public.vendors v
set vendor_type = case
  when exists (
    select 1 from public.categories c
    where c.id = v.category_id and c.category_group = 'street_vendor'
  ) then 'street_vendor'
  when exists (
    select 1 from public.categories c
    where c.id = v.category_id and c.slug in (
      'plumber', 'electrician', 'cobbler', 'tailor', 'carpenter',
      'bicycle-repair', 'home-appliance-repair', 'cleaning-services',
      'laundry-ironing', 'mobile-electronics', 'printing-stationery',
      'gardening-plant-care'
    )
  ) then 'service_provider'
  else v.vendor_type
end;

-- 3. Refresh public_vendors safe view (appends vendor_type at the end)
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
  v.longitude,
  v.vendor_type
from public.vendors v
where v.verification_status = 'approved'
  and v.is_deleted = false;

-- 4. Update handle_new_user() trigger to persist validated vendor_type safely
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
  safe_vendor_type text;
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

  safe_vendor_type := case
    when (new.raw_user_meta_data ->> 'vendor_type') = 'service_provider' then 'service_provider'
    else 'street_vendor'
  end;

  insert into public.users (id, email, full_name, phone, role, preferred_language)
  values (new.id, coalesce(new.email, ''), safe_name, safe_phone, 'vendor', safe_lang)
  on conflict (id) do nothing;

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
        vendor_type,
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
        safe_vendor_type,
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

-- 5. Seed core Street Vendor categories cleanly without modifying the 14 existing categories
insert into public.categories (
  slug, name_en, name_kn, description_en, description_kn,
  icon_name, category_group, subcategories, search_keywords, sort_order, is_active
)
values
  (
    'fruits-vegetables',
    'Fruits, Vegetables & Fresh Produce',
    'ಹಣ್ಣು, ತರಕಾರಿ ಮತ್ತು ತಾಜಾ ಉತ್ಪನ್ನಗಳು',
    'Pushcart and stall vendors selling fresh vegetables, seasonal fruits, greens, and coconuts',
    'ತಾಜಾ ತರಕಾರಿ, ಹಣ್ಣು, ಸೊಪ್ಪು ಮತ್ತು ತೆಂಗಿನಕಾಯಿ ಮಾರಾಟ ಮಾಡುವ ತಳ್ಳುಗಾಡಿ ಮತ್ತು ಸ್ಟಾಲ್ ವ್ಯಾಪಾರಿಗಳು',
    'shopping-basket',
    'street_vendor',
    '["Fresh vegetables","Seasonal fruits","Leafy greens","Tender coconut","Herbs & spices"]'::jsonb,
    array['fruit','fruits','vegetable','vegetables','sabzi','greens','banana','mango','coconut','tender coconut','onion','tomato','produce','vendor','cart','ಹಣ್ಣು','ತರಕಾರಿ','ಸೊಪ್ಪು','ಎಳನೀರು'],
    15,
    true
  ),
  (
    'street-food-beverages',
    'Street Food, Tea & Beverages',
    'ಬೀದಿ ಆಹಾರ, ಚಹಾ ಮತ್ತು ಪಾನೀಯಗಳು',
    'Tea stalls, tiffin carts, chaat corners, fresh juice carts, and homemade snacks',
    'ಚಹಾ ಸ್ಟಾಲ್, ತಿಂಡಿ ಗಾಡಿ, ಚಾಟ್, ತಾಜಾ ಜ್ಯೂಸ್ ಮತ್ತು ಮನೆಯ ತಿಂಡಿ ಮಾರಾಟಗಾರರು',
    'utensils',
    'street_vendor',
    '["Tea & coffee stall","Idli & dosa cart","Chaat & snacks","Fresh fruit juice","Buttermilk & sugarcane"]'::jsonb,
    array['tea','chai','coffee','tiffin','idli','dosa','vada','chaat','pani puri','snacks','juice','sugarcane','food cart','tea stall','ಚಹಾ','ತಿಂಡಿ','ಜ್ಯೂಸ್','ಕಾಫಿ'],
    16,
    true
  ),
  (
    'flowers-puja',
    'Flowers, Garlands & Puja Items',
    'ಹೂವು, ಹಾರ ಮತ್ತು ಪೂಜಾ ಸಾಮಗ್ರಿಗಳು',
    'Flower sellers, jasmine strands, temple garlands, festival leaves, and puja essentials',
    'ಹೂವು ವ್ಯಾಪಾರಿಗಳು, ಮಲ್ಲಿಗೆ ಹೂವು, ದೇವಸ್ಥಾನದ ಹಾರ, ಹಬ್ಬದ ಎಲೆ ಮತ್ತು ಪೂಜಾ ಸಾಮಗ್ರಿಗಳು',
    'flower-2',
    'street_vendor',
    '["Loose flowers","Festival garlands","Jasmine strands","Mango & banana leaves","Camphor & incense"]'::jsonb,
    array['flower','flowers','garland','jasmine','mallige','rose','puja','pooja','incense','agarbatti','festival','temple','ಹೂವು','ಹಾರ','ಮಲ್ಲಿಗೆ','ಪೂಜೆ'],
    17,
    true
  ),
  (
    'street-garments-goods',
    'Street Apparel, Bags & Daily Goods',
    'ಬೀದಿ ಬಟ್ಟೆ, ಬ್ಯಾಗ್ ಮತ್ತು ದೈನಂದಿನ ವಸ್ತುಗಳು',
    'Roadside clothes stalls, bangles, belts, wallets, umbrellas, kitchen utensils, and daily items',
    'ರಸ್ತೆಬದಿ ಬಟ್ಟೆ, ಬಳೆ, ಬೆಲ್ಟ್, ಪರ್ಸ್, ಛತ್ರಿ, ಅಡುಗೆ ಪಾತ್ರೆ ಮತ್ತು ದೈನಂದಿನ ಬಳಕೆಯ ವಸ್ತುಗಳು',
    'shopping-bag',
    'street_vendor',
    '["Casual wear & sarees","Bangles & accessories","Belts & wallets","Kitchen & steel items","Stationery & daily goods"]'::jsonb,
    array['clothes','garments','saree','bangles','accessories','belt','wallet','umbrella','utensils','steel','plastic','kitchenware','stall','bazaar','ಬಟ್ಟೆ','ಬಳೆ','ಪಾತ್ರೆ'],
    18,
    true
  )
on conflict (slug) do update set
  name_en = excluded.name_en,
  name_kn = excluded.name_kn,
  description_en = excluded.description_en,
  description_kn = excluded.description_kn,
  icon_name = excluded.icon_name,
  category_group = excluded.category_group,
  subcategories = excluded.subcategories,
  search_keywords = excluded.search_keywords,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;
