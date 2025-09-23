# Project Summary & Current Status

## 1. Project Vision & Current Status

The primary goal is to build a premium, curated rental platform for expats and digital nomads in Vietnam, starting with Da Nang and Hoi An. The core mission is to provide a "frictionless experience" by offering vetted, high-quality properties.

The project has evolved beyond its initial Minimum Viable Product (MVP) phase, which was designed as a simple "Curated Directory." The focus has shifted significantly towards implementing the advanced, AI-powered features of **Phase 2**, which aim to reduce manual workload and create a superior user experience.

The application is currently functional, with the core AI search and property display systems in place. Recent efforts have been focused on fixing critical bugs and refining the technical architecture to ensure stability and correctness.

## 2. Technical Architecture

The project uses a modern, serverless architecture that separates the frontend application from the backend logic.

*   **Frontend:** A web application built with **React**, **Vite**, and **TypeScript**. Styling is handled by **Tailwind CSS** with **`shadcn/ui`** components.
*   **Backend:** A fully serverless backend powered by **Supabase**, which provides:
    *   **Database:** A **PostgreSQL** database serves as the single source of truth for all property, booking, and user data.
    *   **Serverless Functions:** Custom backend logic is handled by **Deno-based Edge Functions**.
    *   **Authentication & Storage:** User accounts and property images are managed by Supabase Auth and Supabase Storage.
*   **AI Integration:** Google's **Gemini** models are used via the Deno Edge Functions to power the natural language search.

### Deno Configuration (Configuration Isolation)

A critical aspect of the project's setup is the **Configuration Isolation** that allows the Node.js-based frontend and the Deno-based backend to coexist without conflict.

*   **Frontend Configuration:** The React code in the `/src` directory is governed by a root `tsconfig.app.json` file. This file configures the standard TypeScript server for the frontend, enabling JSX and path aliases (e.g., `@/*`).
*   **Backend Configuration:** The Deno functions in `supabase/functions` are handled by a separate configuration:
    *   A **`deno.json`** file at the project root defines the import maps (`std/`, `@supabase/supabase-js`) for the Deno runtime.
    *   A **`.vscode/settings.json`** file at the project root uses `"deno.enablePaths": ["supabase/functions"]` to instruct the VS Code Deno extension to *only* analyze the files within the functions directory. This prevents the Deno language server from incorrectly trying to parse the React code.

## 3. API Data Transfer Protocol

A strict protocol is followed for sending data from the frontend to the backend to ensure consistency and prevent errors. All data is sent as a JSON object in the request body with keys directly corresponding to the expected parameters.

*   **Supabase RPC Calls (`search_properties`):** When calling a database function, the JSON object's keys must be the exact named arguments the function expects. The parameters should be at the top level, not nested.
    *   *Example (`Hero.tsx` -> `natural-language-search`):*
        ```json
        {
          "query": "Pet-friendly apartments in Da Nang under 10 million"
        }
        ```
    *   The `natural-language-search` function then translates this into a flat JSON object for the `search_properties` database function:
        ```json
        {
          "p_city": "Da Nang",
          "p_min_bedrooms": 2
          // ... other parameters
        }
        ```

*   **Database Table Operations (Inserts/Updates):** When creating or updating records (e.g., in the `inquiries` or `bookings` table), the JSON object's keys must exactly match the column names defined in the database schema.
    *   *Example (Submitting an inquiry via `BookingModal.tsx`):*
        ```json
        {
          "property_id": "uuid_of_property",
          "user_id": "uuid_of_client",
          "full_name": "Client Name",
          "email": "client@example.com",
          "phone_number": "0123456789",
          "message": "I am interested in this property..."
        }
        ```

*   **Frontend-Controlled Formatting:** The frontend is responsible for constructing any final, human-readable messages (e.g., WhatsApp notifications). The backend deals only with the structured, raw data.

## 4. The Hybrid AI Search: How It Works

The AI search is the core feature of the application. It is designed as a hybrid system that combines the precision of database filtering with the contextual understanding of a Large Language Model (LLM), acting like a knowledgeable "AI Property Broker."

The process involves a multi-step data flow across several key files:

**Step 1: User Query (Frontend)**
*   **File:** `src/components/Hero.tsx`
*   **Action:** A user types a natural language query (e.g., "A bright, pet-friendly 2-bedroom apartment near the beach in Da Nang").
*   **Data Sent:** The frontend sends a simple JSON object to the backend in the request body.
    ```json
    {
      "query": "A bright, pet-friendly 2-bedroom apartment near the beach in Da Nang"
    }
    ```

**Step 2: AI Translation & Database Retrieval (Backend)**
*   **File:** `supabase/functions/natural-language-search/index.ts`
*   **Action (Pass 1 - The "Smart Translator"):** The Edge Function receives the query. It uses a detailed `systemPrompt` (the AI's "rule book") to instruct the Gemini AI to translate the query into a structured JSON object of database filters.
    ```json
    {
      "p_city": "Da Nang",
      "p_area": "Beach Side",
      "p_is_beachfront": true,
      "p_min_bedrooms": 2,
      "p_amenities": ["is_bright", "is_pet_friendly"]
    }
    ```
*   **Action (Database Call):** The function then calls a PostgreSQL function in the database (`search_properties`) with these exact filters.
    *   **File:** `supabase/migrations/..._update_search_properties_function_with_all_filters.sql`
    *   The database efficiently retrieves a list of candidate properties that strictly match these structured filters.

**Step 3: AI Re-ranking & Verification (Backend)**
*   **File:** `supabase/functions/natural-language-search/index.ts`
*   **Action (Pass 2 - The "Expert Broker"):** The function now takes the list of candidate properties and the user's *original* query and makes a second call to the Gemini AI. The AI is given a new, highly specific prompt to:
    1.  **Re-rank** the properties based on how well their descriptions match the qualitative aspects of the query ("bright").
    2.  **Perform a "Critical Verification Step"** to read the descriptions and *exclude* any property that explicitly contradicts a core requirement (e.g., a property that says "no pets allowed").
*   **Data Returned:** The function returns the final, re-ranked, and verified list of properties, along with the filters it extracted and a human-readable "understanding" string.

**Step 4: Displaying Results (Frontend)**
*   **File:** `src/pages/AIResults.tsx`
*   **Action:** This page receives the final list of properties and displays them using the `<PropertyCard />` component.
*   **Caching:** The search results and filters are encoded and stored in the URL as search parameters. This ensures that if the user navigates to a property and then clicks the "back" button, the results are loaded instantly from the URL cache without performing a new, costly search.

## 5. The Relationship Between AI and Normal Search

The AI and traditional search functionalities are unified into a single, seamless hybrid system.

*   **File:** `src/pages/AIResults.tsx`
*   **File:** `src/components/PropertySearch.tsx`
*   **Action:** When an AI search is performed, the structured `filters` returned by the `natural-language-search` function are used to **pre-populate the state of the `<PropertySearch />` component.** For example, if the AI detects `"p_min_bedrooms": 2`, the "2 Bedrooms" filter in the advanced search form will automatically be selected.
*   **The Benefit:** This allows the user to start with a broad, conversational AI query and then use the traditional filter UI to precisely refine the results. A subsequent manual filter change will trigger a new database search that combines the original AI-extracted filters with the user's manual adjustments.

## 6. The "Single Source of Truth": `database.types.ts`

*   **File:** `supabase/functions/_shared/database.types.ts`
*   **Purpose:** This file is the most critical piece of the project's architecture for ensuring stability. It is an auto-generated file that contains the TypeScript definitions for your entire database schema (all tables, columns, and function signatures).
*   **How it Works:** By importing types from this single file across the entire application (in both the frontend React components and the backend Deno functions), we guarantee that all parts of the system have the exact same understanding of the data's shape. This has been crucial in fixing numerous bugs and preventing future errors related to data inconsistency.
