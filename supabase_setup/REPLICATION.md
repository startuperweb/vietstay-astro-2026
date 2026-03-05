# Supabase Backend Replication Guide

Follow this guide to recreate the "Danang Dream Rentals" backend in a new Supabase project.

## Prerequisites
- A new [Supabase Project](https://supabase.com)
- [Supabase CLI](https://supabase.com/docs/guides/cli) installed and linked to your project
- Google Cloud Project with the following APIs enabled:
    - **Generative AI API** (for Gemini search/chat)
    - **Geocoding API** (optional, for automated map pinning)

## Step 1: Database Schema
1.  **Run Migrations**: If you have the repo locally, simply run:
    ```bash
    supabase db push
    ```
    This will apply all migrations in `supabase/migrations/` sequentially.
2.  **SQL Editor (Manual)**: Alternatively, run the latest combined SQL scripts in the Supabase SQL Editor to sets up tables (`properties`, `property_images`, `user_favorites`, `viewings`) and functions (`search_properties`, `increment_view_count`).

## Step 2: Edge Functions Setup
We use 4 main Edge Functions for AI and Geocoding:

1.  **AI Search**: `natural-language-search`
2.  **AI Chat**: `ai-chat`
3.  **Manual Geocoding**: `geocode-address`
4.  **Batch Geocoding**: `batch-geocode`

### Configure Secrets
Run these commands to set up the necessary API keys in Supabase:
```bash
# For Gemini AI and Geocoding
supabase secrets set GOOGLE_API_KEY=your_google_api_key

# For internal Supabase access within functions
supabase secrets set SUPABASE_URL=your_project_url
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### Deploy Functions
```bash
supabase functions deploy natural-language-search --no-verify-jwt
supabase functions deploy ai-chat --no-verify-jwt
supabase functions deploy geocode-address --no-verify-jwt
supabase functions deploy batch-geocode --no-verify-jwt
```

## Step 3: Storage
1.  Go to **Storage** in the Supabase Dashboard.
2.  Create a public bucket named `property-images`.
3.  Add the following RLS policy to allow public reads and authenticated uploads:
    - **SELECT**: `true` (public)
    - **INSERT**: `authenticated` users only.

## Step 4: Environment Variables
Update your `.env` file with the new project details:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

---
**Note:** For first-time setups, you may want to run `batch-geocode` once after seeding data to populate the map coordinates if you aren't using the manual entry method.
