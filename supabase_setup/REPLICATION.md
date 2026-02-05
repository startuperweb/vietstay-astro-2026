# Supabase Backend Replication Guide

Use this guide to recreate the entire "Danang Dream Rentals" backend in a new Supabase project.

## Prerequisites
- A new [Supabase Project](https://supabase.com)
- Standard Supabase schema settings (Public schema enabled)

## Step 1: Initialize Database Schema
1. Open your project on the **Supabase Dashboard**.
2. Go to the **SQL Editor** in the left sidebar.
3. Click **"New query"**.
4. Copy the entire contents of [complete_setup.sql](./complete_setup.sql) and paste them into the editor.
5. Click **"Run"**.
   - This will create all enums, tables (profiles, properties, inquiries, etc.), RLS policies, and core search functions.

## Step 2: Seed Initial Data
1. Create another **New query** in the SQL Editor.
2. Copy the contents of [seed_data.sql](./seed_data.sql) and paste them into the editor.
3. Click **"Run"**.
   - This will populate your database with 20+ properties, including the fixed images and optimized search content.

## Step 3: Configure Storage
1. Go to **Storage** in the left sidebar.
2. Create a new bucket named `property-images`.
3. Set the bucket to **"Public"**.
   - *Note: Our seed data currently references local `/images/properties/` paths for a local dev server. For a cloud deployment, you should upload your assets here and update the `property_images` table URLs.*

## Step 4: Environment Variables
Ensure your frontend `.env` file is updated with the new project's credentials:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

---
**Tip:** If you are developing locally with the Supabase CLI, you can simply place these files in your `supabase/` directory (renaming `complete_setup.sql` as a migration) and run `supabase db reset`.
