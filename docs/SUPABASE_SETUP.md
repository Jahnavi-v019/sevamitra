# Seva Mitra — Supabase Free Setup Guide (₹0 Budget)

This guide explains how to set up your free Supabase backend for **Seva Mitra** without adding any credit card or billing details.

---

## 1. Free Plan Quotas & Cost Rules

Supabase's **Free plan** includes:
- **PostgreSQL Database**: up to `500 MB`
- **File Storage**: up to `1 GB`
- **Authentication**: up to `50,000` monthly active users

To stay comfortably inside these free limits (₹0 spending):
1. Do **not** upgrade to Pro or enter any billing/card details.
2. Compress vendor profile photos before uploading (our storage bucket enforces a `2 MB` max limit on `vendor-photos`).
3. Host explainer videos on YouTube and store only the video URL in `learning_resources` instead of uploading large `.mp4` files to Supabase Storage.
4. Never collect real Aadhaar numbers, PAN numbers, bank details, or sensitive identity documents.

---

## 2. Create Your Free Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in with GitHub or email.
2. Click **New Project**.
3. Choose your Organization (Free plan) and fill in:
   - **Project Name**: `seva-mitra`
   - **Database Password**: choose a strong password and save it safely.
   - **Region**: choose **Mumbai (`ap-south-1`)** for fast access in Karnataka/India.
4. Wait ~1–2 minutes for the project to finish provisioning.

---

## 3. Run the Database Schema & Seed Data

1. Open your Supabase project dashboard.
2. In the left sidebar, click **SQL Editor**.
3. Click **New query**, copy the entire contents of `supabase/schema.sql`, and click **Run**.
   - This creates the 5 tables (`users`, `categories`, `vendors`, `services`, `learning_resources`), the `public_vendors` safe view, security triggers, Row Level Security (RLS) policies, and the 3 Storage buckets (`vendor-photos`, `learning-pdfs`, `vendor-verification`).
4. Open another **New query**, copy the contents of `supabase/seed.sql`, and click **Run**.
   - This inserts the 7 bilingual English/Kannada service categories.

---

## 4. Configure Local Environment Variables

1. In the project root, copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. In Supabase Dashboard, go to **Project Settings -> API** (or **Data API / API Keys**):
   - Copy **Project URL** into `NEXT_PUBLIC_SUPABASE_URL`
   - Copy **anon / public key** into `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Copy **service_role key** into `SUPABASE_SERVICE_ROLE_KEY`
3. Keep `NEXT_PUBLIC_SITE_URL=http://localhost:3000` for local development.

> **Security Warning:** Never prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`, never import `src/lib/supabase/admin.ts` into a Client Component, and never commit `.env.local` to Git (`.gitignore` already ignores `.env.local`).

---

## 5. How Admin Accounts Will Be Created Safely

Public signup can **only** create `vendor` accounts (`handle_new_user` trigger enforces `role = 'vendor'`).  
To promote your own account to Admin once Phase 3/4 Auth is connected:

1. Register a normal user account in Authentication -> Users.
2. Open **SQL Editor** in Supabase and run:
   ```sql
   update public.users
   set role = 'admin'
   where email = 'your-admin-email@example.com';
   ```
3. Only the database owner (via Supabase Dashboard SQL Editor or `service_role`) can assign `admin`.
