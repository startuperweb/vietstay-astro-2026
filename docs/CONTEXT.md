### Executive Summary & Brand Positioning

**Business Name (Suggestion):** "Da Nang Dwelling", "Hoi An Homes", or something more modern like "Nomad Haven VN", "SettleIn Vietnam".

**Elevator Pitch:** We are a premium, curated rental platform for Western expats and digital nomads in Da Nang and Hoi An. We provide verified, high-quality apartments with transparent pricing and Western-standard amenities, all supported by an English-first service and AI-powered tools to make finding and managing your home effortless. We eliminate the language and cultural barriers of the local market.

**Target Audience:** Digital Nomads, Expatriates on work contracts, Long-term "slowmads" and retirees.

**Key Differentiators:**
1.  **Curation & Quality Control:** Every property is personally vetted against a "Western Standard" checklist. No mold, fast WiFi, functional workspace, etc.
2.  **Transparency:** Fixed, all-inclusive (or clearly itemized) pricing. No hidden fees.
3.  **Frictionless Experience:** English-first communication, AI-powered search, and future digital contract/payment management.
4.  **Cultural Bridge:** We understand the needs of both Western tenants and Vietnamese landlords, acting as a trusted intermediary.

---

### Phased Rollout Plan

It's smart to start lean. Getting bogged down in future features is a classic startup mistake. Here's a phased approach.

#### Phase 1: The Minimum Viable Product (MVP) - "The Curated Directory"

**Goal:** Prove the core business model. Can you find quality apartments and connect them with tenants? Generate initial revenue and build a brand reputation.

**Core Features (Web App):**

1.  **Public-Facing Website:**
    *   **Homepage:** A beautiful landing page explaining your value proposition.
    *   **Listings Page:** A gallery/list of all available properties.
    *   **Powerful Filtering System:** Users must be able to filter by ALL the important features you listed (price range, bedrooms, area, pool, gym, wifi speed, etc.). This is your non-AI search and is critical.
    *   **Detailed Property Page:**
        *   High-quality photos and a video walkthrough.
        *   Clear, fixed price in USD and VND.
        *   Detailed description written in perfect English.
        *   An "Amenities Checklist" showing all features (Pool: Yes, Fast WiFi: Yes, Desk & Chair: Ergonomic, etc.).
        *   Map view (e.g., Google Maps embed).
        *   Information about the neighborhood (distance to beach, market, cafes).
    *   **"Inquire Now" Form:** A simple form on each property page. It captures the user's name, email, desired move-in date, and length of stay. This lead goes directly to your email.

2.  **Super Admin Dashboard (Your Back-office):**
    *   Full CRUD (Create, Read, Update, Delete) functionality for properties.
    *   Manage property photos and details.
    *   View and manage inquiries from potential tenants.
    *   Ability to mark a property as "Available", "Pending", or "Rented".

**Why this MVP works:**
*   It's fast to build.
*   It allows you to operate the business manually at first. You handle inquiries, schedule viewings, and manage contracts via email/WhatsApp. This is invaluable for learning the market.
*   It focuses on the most important thing: **the quality of the listings**. Your brand will be built on this, not the tech.

---

#### Phase 2: Platform Enhancement & Automation

**Goal:** Improve user experience, reduce your manual workload, and introduce the core AI features.

**New Features:**

1.  **Tenant Accounts:**
    *   Users can sign up/log in (using Supabase Auth).
    *   Save favorite properties.
    *   Manage their profile.

2.  **AI-Powered Natural Language Search:**
    *   The search bar on the homepage becomes the primary search tool.
    *   User query ("A two bedroom apartment in walking distance to the beach, airy, working space and fast internet") is sent to Gemini.
    *   Gemini translates this into a structured JSON object that your backend uses to query the database.

3.  **Tenant Dashboard (Post-Booking):**
    *   **Digital Lease Management:** Upload a PDF of the signed lease.
    *   **AI Contract Analysis:** When a lease is uploaded, an AI function processes it to extract and display key info:
        *   Monthly Rent & Due Date (with payment reminders).
        *   Contract Start/End Dates.
        *   Deposit Amount.
        *   Key clauses summarized in plain English.
    *   **Payment History:** A log of all rent payments (you would manually update this at first).

4.  **Admin Dashboard Enhancements:**
    *   Tenant relationship management (CRM).
    *   Lease and payment tracking for all tenants.

---

#### Phase 3: Building the Expat Ecosystem

**Goal:** Become the indispensable "super app" for long-term residents in Da Nang/Hoi An, increasing customer lifetime value.

**New Features:**

1.  **Visa Tracking Service:**
    *   Tenants enter their visa type and expiry date in their dashboard.
    *   AI-powered reminders: "Your visa expires in 30 days. Click here to see visa run options."
    *   Connect them with trusted visa agents (a new revenue stream).

2.  **Integrated Services Marketplace:**
    *   **Vehicle Rental:** Partner with a reliable provider. Users can book via your platform.
    *   **Cleaning Services:** Book one-off or recurring cleaning.
    *   **Water Delivery:** A simple "Order Water" button in their dashboard.

3.  **Advanced AI Features:**
    *   **AI Video Analysis:** When you upload a video walkthrough to the admin panel, an AI model analyzes it to auto-tag features ("balcony detected", "western-style kitchen detected", "bright lighting detected"), saving you manual data entry time.

---

### Technical Implementation Plan (For your AI Coder)

Here is a breakdown for my AI coding agent, using my chosen stack.

**Backend: Supabase**

**1. Database Schema (Postgres Tables):**

`profiles` (managed by Supabase Auth)
- `id` (uuid, references auth.users)
- `full_name` (text)
- `avatar_url` (text)
- `phone_number` (text)
- `role` (enum: 'tenant', 'admin') - *Crucial for permissions*

`properties`
- `id` (uuid, primary key)
- `created_at` (timestamp)
- `title` (text)
- `description` (text)
- `address` (text)
- `location` (geography, for PostGIS distance queries)
- `city` (enum: 'Da Nang', 'Hoi An')
- `area` (enum: 'An Thuong', 'Son Tra', 'Cam An', etc.)
- `monthly_rent_vnd` (integer)
- `deposit_vnd` (integer)
- `size_sqm` (integer)
- `bedrooms` (integer)
- `bathrooms` (integer)
- `floor_number` (integer)
- `status` (enum: 'available', 'pending', 'rented')
- `is_serviced` (boolean, default: false)
- `has_balcony` (boolean, default: false)
- `has_pool` (boolean, default: false)
- `has_gym` (boolean, default: false)
- `has_tv` (boolean, default: false)
- `has_kitchen` (boolean, default: true)
- `is_airy` (boolean, default: false)
- `is_bright` (boolean, default: false)
- `wifi_speed` (enum: 'normal', 'fast', 'fiber')
- `workspace_type` (enum: 'none', 'simple_desk', 'ergonomic_setup')
- `notes_private` (text) - *For your internal notes*

`property_images`
- `id` (uuid, primary key)
- `property_id` (uuid, foreign key to `properties`)
- `image_url` (text, from Supabase Storage)
- `sort_order` (integer)

`leases` (For Phase 2)
- `id` (uuid, primary key)
- `property_id` (uuid, foreign key to `properties`)
- `tenant_id` (uuid, foreign key to `profiles`)
- `start_date` (date)
- `end_date` (date)
- `monthly_rent_vnd` (integer)
- `contract_pdf_url` (text)
- `ai_summary` (jsonb) - *Store the structured data from Gemini here*

`app_settings` (For AI model flexibility)
- `key` (text, primary key, e.g., 'llm_model_name')
- `value` (text, e.g., 'gemini-1.5-flash-latest')

**2. AI Integration (Supabase Edge Functions):**

Create a Supabase Edge Function called `natural-language-search`.

*   **Input:** User's text query.
*   **Process:**
    1.  Read the current AI model name from the `app_settings` table.
    2.  Construct a carefully engineered prompt for Gemini. This is the "secret sauce".
        ```prompt
        You are an API that converts natural language real estate queries into a structured JSON filter. Analyze the following user query: "{USER_QUERY}"

        Extract the following parameters based on these rules:
        - bedrooms: integer
        - location_keywords: an array of strings like "beach", "city center", "An Thuong"
        - amenities: an array of strings. Map user terms to our system terms: "working space" -> "ergonomic_setup", "fast internet" -> "fast", "pool" -> "pool".
        - characteristics: an array of strings like "airy", "bright".

        If a parameter is not mentioned, omit it from the JSON. Respond ONLY with the JSON object.
        ```
    3.  Call the Google AI Gemini API with this prompt.
    4.  Parse the JSON response from Gemini.
    5.  Construct a Postgres SQL query for the `properties` table based on the parsed JSON.
*   **Output:** A list of matching properties.

**3. Super Admin Model Switching:**

In your admin dashboard, create a settings page. It will have a simple input field for "AI Model Name" which updates the `llm_model_name` value in the `app_settings` table. The Edge Function will automatically pick up the new model on its next run.