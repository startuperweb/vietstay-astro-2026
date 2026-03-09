# Danang Dream Rentals - Master Roadmap (Astro, SEO, & AI)

This plan outlines the systematic migration to the Astro framework, implementation of deep SEO controls, and development of a "Smart Admin" workflow driven by AI.

## User Review Required

> [!IMPORTANT]
> **Framework Shift**: Migrating from Vite/React (SPA) to Astro is a significant architectural change. Astro will primarily serve static content with islands of interactivity, which is superior for SEO and speed.
> **URL Slugs**: Existing links to properties will change from `/property/:id` to descriptive slugs like `/rentals/modern-villa-my-khe-danang`. We will need redirections.
> **AI Token Costs**: The feature extraction and automatic translations will incur Gemini API token costs during property creation.

---

## Phase 1: Database & i18n Infrastructure

We need to prepare the database to house all the new "Smart" and "SEO" data.

### [supabase/migrations]

#### [NEW] [xxxx_smart_seo_i18n_update.sql](file:///c:/Users/Huawei/Desktop/My%20Projects/AI%20Projects/Vietstay2026/danangdream-rentals/supabase/migrations/xxxx_smart_seo_i18n_update.sql)
- **Properties Table**: 
    - `meta_title`, `meta_description`, `url_slug` (indexed).
    - `multilingual_titles` (jsonb: `{en: '...', vi: '...', ru: '...'}`).
    - `multilingual_descriptions` (jsonb).
    - `is_archived` (boolean).
- **Property Images Table**:
    - `meta_title`, `meta_description`, `caption`, `seo_filename`.
- **Wards Reference Table**:
    - A static lookup table for `address_parts` -> `ward_name` to allow auto-detection without AI costs.

---

## Phase 2: Framework Migration (Vite -> Astro)

This is the foundation for performance and SEO.

### [Astro Migration]
- Initialize Astro in the project root.
- Configure i18n routing for the 9 requested languages:
    - `danangdream.vn/vi/...`
    - `danangdream.vn/en/...`
    - etc.
- Migrate React components as "Astro Islands" where interactivity is needed (e.g., search bars, maps).
- Implement Server-Side Rendering (SSR) for property pages to allow full SEO indexing of dynamic content.

---

## Phase 3: SEO & Multilingual Implementation

### [SEO Component System]
- Create an `<SEO />` component for Astro layouts that handles:
    - Dynamic titles and meta descriptions.
    - Open Graph (OG) tags for Facebook/social sharing.
    - Twitter cards.
    - Canonical tags.

### [Multilingual UI]
- Implement a language switcher.
- Set up a localization system (e.g., `astro-i18next` or similar) for UI strings (Buttons, Nav, Headers).

---

## Phase 4: Smart Admin Workflow (AI & Automation)

### [Admin Dashboard Enhancements]

#### [MODIFY] [PropertyForm.tsx](file:///c:/Users/Huawei/Desktop/My%20Projects/AI%20Projects/Vietstay2026/danangdream-rentals/src/components/admin/PropertyForm.tsx)
- **Auto-Feature Extraction**: A button next to the description text area that sends the text to Gemini. Gemini returns a JSON of amenities (Washing machine: true, Pool: true, etc.) which auto-marks the checkboxes.
- **AI Translation**: A "Generate Translations" button that takes the source description and uses Gemini to translate it into the other 8 languages.
- **Auto-Ward Detection**: A listener on the `address` field that checks the new `wards_reference` table and auto-selects the Ward dropdown.
- **SEO Panel**: New section for managing meta titles, descriptions, and custom slugs.

---

## Phase 5: AI Chat Widget & Knowledge Base

### [AI Chatbot Assistant]
- **Component**: A persistent floating bubble widget.
- **Capabilities**: Can answer questions about Wards, legalities, and app usage.
- **Knowledge Management**:
    - Create a `knowledge_base` table in Supabase.
    - Admin UI to Add/Edit/Delete articles.
    - RAG (Retrieval Augmented Generation) logic in an Edge Function to provide the chatbot with context.

---

## Verification Plan

### Automated Tests
- Check all 9 language routes for correct header/UI text.
- Verify meta tags on property pages using `seo-checker` scripts.
- Test AI extraction logic with sample descriptive texts.

### Manual Verification
- Share a property link on social media to verify OG image and description.
- Test the language toggle and ensure the AI search context switches correctly.
