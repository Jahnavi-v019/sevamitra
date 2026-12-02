# Seva Mitra — Phase 4 Admin Setup & Security Guide

Follow these steps once in your **Supabase Dashboard -> SQL Editor** to finish preparing the Admin Dashboard.

---

## 1. Run the Phase 4 Migration SQL

Open **Supabase Dashboard -> SQL Editor -> New query**, paste the contents of `supabase/phase4_admin_migration.sql`, and click **Run**:

```sql
alter table public.vendors
  add column if not exists admin_note text not null default '';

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
```

This keeps all existing tables and RLS policies intact while adding `admin_note` for internal admin review notes.

---

## 2. Create Your First Administrator Account Safely

Seva Mitra **never** allows public admin registration and **never** lets users change their own role.

To create your first admin account safely:

1. Create a user account first:
   - Either register via `/register` using your designated admin email, **or** create the user inside **Supabase Dashboard -> Authentication -> Users -> Add user**.
   - *(If you used Dashboard -> Add user, confirm the email exists in `public.users` — `handle_new_user()` creates it automatically with `role = 'vendor'`.)*
2. Open **Supabase Dashboard -> SQL Editor -> New query** and run:
   ```sql
   update public.users
   set role = 'admin'
   where email = 'your-admin-email@example.com';
   ```
3. Verify the change:
   ```sql
   select id, email, role, is_active
   from public.users
   where email = 'your-admin-email@example.com';
   ```
4. Sign in at `http://localhost:3000/login` using that admin email and password—you will be redirected automatically to `/admin`.

> **Tip for testing vendor restrictions:** Keep a separate email for your test vendor account (`role = 'vendor'`) and another email for your admin account (`role = 'admin'`).
