# Project Summary & Current Status

## 1. Project Vision & Current Status

The primary goal is to build a premium, curated rental platform for expats and digital nomads in Vietnam, starting with Da Nang and Hoi An. The core mission is to provide a "frictionless experience" by offering vetted, high-quality properties.

The project has evolved beyond its initial Minimum Viable Product (MVP) phase. We have successfully implemented a hybrid AI search system, a sophisticated property management dashboard, and a real-world map integration.

### Most Recent Accomplishments:
- **Manual Coordinate Paste**: Administrators can now copy coordinates from Google Maps and paste them directly into a single field in the Admin Dashboard, which automatically parses them for map pinning.
- **Improved Geocoding Debugging**: Enhanced the `geocode-address` Edge Function with detailed error reporting to troubleshoot API permissions.
- **Database Refinement**: Fixed a missing `increment_view_count` RPC and added a `views_count` column to track property popularity.
- **Map UI UX**: Added "Glow rings" for perfect AI matches, building-level "jitter" to prevent pin stacking, and larger, high-contrast popups with real addresses.

## 2. Technical Architecture

*   **Frontend:** React, Vite, TypeScript, Tailwind CSS, shadcn/ui.
*   **Backend:** Supabase (PostgreSQL, Edge Functions, Auth, Storage).
*   **AI:** Gemini Pro / Flash models for search and chat logic.
*   **Maps**: Leaflet for interactive property visualization.

## 3. The Hybrid AI Search
The system uses a two-pass AI logic:
1. **Extraction**: Gemini translates natural language into structured SQL filters.
2. **Refinement**: Gemini re-ranks the results from the database to ensure qualitative matches (e.g., "bright," "quiet").

## 4. Key Workflows

### Adding a Property
1. Enter basic details in the Admin Dashboard.
2. **Coordinates**: Copy coordinates from Google Maps (Right-click -> Copy) and paste into the "Map Coordinates" field.
3. **Images**: Upload and manage via the `PropertyImageManager`.

### Inquiry Flow
1. User submits a request via the property page.
2. Front-end triggers a **WhatsApp** message with pre-filled property details.
3. Inquiry is saved to the database for admin tracking.

## 5. Next Steps
- [ ] Implement formal user accounts and "Saved Properties" dashboard.
- [ ] Expand property categories (e.g., Commercial, Short-term).
- [ ] Enhance SEO and social sharing metadata.
mless hybrid system.

*   **File:** `src/pages/AIResults.tsx`
*   **File:** `src/components/PropertySearch.tsx`
*   **Action:** When an AI search is performed, the structured `filters` returned by the `natural-language-search` function are used to **pre-populate the state of the `<PropertySearch />` component.** For example, if the AI detects `"p_min_bedrooms": 2`, the "2 Bedrooms" filter in the advanced search form will automatically be selected.
*   **The Benefit:** This allows the user to start with a broad, conversational AI query and then use the traditional filter UI to precisely refine the results. A subsequent manual filter change will trigger a new database search that combines the original AI-extracted filters with the user's manual adjustments.

## 6. The "Single Source of Truth": `database.types.ts`

*   **File:** `supabase/functions/_shared/database.types.ts`
*   **Purpose:** This file is the most critical piece of the project's architecture for ensuring stability. It is an auto-generated file that contains the TypeScript definitions for your entire database schema (all tables, columns, and function signatures).
*   **How it Works:** By importing types from this single file across the entire application (in both the frontend React components and the backend Deno functions), we guarantee that all parts of the system have the exact same understanding of the data's shape. This has been crucial in fixing numerous bugs and preventing future errors related to data inconsistency.
