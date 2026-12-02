-- ============================================================================
-- Seva Mitra — Initial Bilingual Seed Data (Categories)
-- Safe to run multiple times (idempotent upsert by slug).
-- ============================================================================

insert into public.categories (
  slug,
  name_en,
  name_kn,
  description_en,
  description_kn,
  sort_order,
  is_active
)
values
  (
    'cobbler',
    'Cobbler',
    'ಚಮ್ಮಾರ',
    'Footwear repair, stitching, sole replacement, and polishing',
    'ಪಾದರಕ್ಷೆ ದುರಸ್ತಿ, ಹೊಲಿಗೆ, ಸೋಲ್ ಬದಲಾವಣೆ ಮತ್ತು ಪಾಲಿಶ್',
    1,
    true
  ),
  (
    'plumber',
    'Plumber',
    'ಪ್ಲಂಬರ್',
    'Tap repair, pipe leaks, bathroom fittings, and drainage',
    'ನಲ್ಲಿ ದುರಸ್ತಿ, ಪೈಪ್ ಸೋರಿಕೆ, ಬಾತ್‌ರೂಮ್ ಫಿಟ್ಟಿಂಗ್ ಮತ್ತು ಒಳಚರಂಡಿ',
    2,
    true
  ),
  (
    'carpenter',
    'Carpenter',
    'ಬಡಗಿ',
    'Door hinges, furniture repair, locks, and woodwork',
    'ಬಾಗಿಲು ಕೀಲು, ಪೀಠೋಪಕರಣ ದುರಸ್ತಿ, ಬೀಗ ಮತ್ತು ಮರಗೆಲಸ',
    3,
    true
  ),
  (
    'electrician',
    'Electrician',
    'ಎಲೆಕ್ಟ್ರಿಷಿಯನ್',
    'Switches, fan fitting, wiring checks, and small appliances',
    'ಸ್ವಿಚ್‌ಗಳು, ಫ್ಯಾನ್ ಜೋಡಣೆ, ವೈರಿಂಗ್ ತಪಾಸಣೆ ಮತ್ತು ಸಣ್ಣ ಉಪಕರಣಗಳು',
    4,
    true
  ),
  (
    'tailor',
    'Tailor',
    'ದರ್ಜಿ',
    'Alterations, zip replacement, blouse & uniform stitching',
    'ಬಟ್ಟೆ ತಿದ್ದುಪಡಿ, ಜಿಪ್ ಬದಲಾವಣೆ, ಬ್ಲೌಸ್ ಮತ್ತು ಸಮವಸ್ತ್ರ ಹೊಲಿಗೆ',
    5,
    true
  ),
  (
    'bicycle-repair',
    'Bicycle Repair',
    'ಸೈಕಲ್ ದುರಸ್ತಿ',
    'Puncture repair, brake tuning, chain and wheel servicing',
    'ಪಂಕ್ಚರ್ ದುರಸ್ತಿ, ಬ್ರೇಕ್ ಸರಿಪಡಿಸುವಿಕೆ, ಚೈನ್ ಮತ್ತು ಚಕ್ರ ಸೇವೆ',
    6,
    true
  ),
  (
    'other',
    'Other Local Services',
    'ಇತರೆ ಸ್ಥಳೀಯ ಸೇವೆಗಳು',
    'Umbrella repair, knife sharpening, gas stove & lock services',
    'ಛತ್ರಿ ದುರಸ್ತಿ, ಚಾಕು ಮಸೆತ, ಗ್ಯಾಸ್ ಸ್ಟೌವ್ ಮತ್ತು ಬೀಗ ಸೇವೆಗಳು',
    7,
    true
  )
on conflict (slug) do update set
  name_en = excluded.name_en,
  name_kn = excluded.name_kn,
  description_en = excluded.description_en,
  description_kn = excluded.description_kn,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;
