-- ============================================================================
-- Seva Mitra — Phase 4 Admin Verification Migration
-- Run this once in your Supabase Dashboard -> SQL Editor.
-- Safe and idempotent (does not drop or duplicate existing tables).
-- ============================================================================

-- 1. Add internal admin verification note column to existing vendors table
alter table public.vendors
  add column if not exists admin_note text not null default '';

-- 2. Extend vendor verification guard trigger so vendors cannot edit admin_note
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

-- ============================================================================
-- 3. OPTIONAL: Promote your first Admin account safely
-- First register a normal account via /register (or Authentication -> Users),
-- then replace the email below and run ONLY this UPDATE statement:
--
-- update public.users
-- set role = 'admin'
-- where email = 'your-admin-email@example.com';
-- ============================================================================
