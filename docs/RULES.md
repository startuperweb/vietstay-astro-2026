# Project Blueprint: The Vietnam Property Rental Platform

This document outlines the strict rules, constraints, and preferences for the development of this project. It must be read and adhered to before any code is modified.

### 1. Project Vision & Goal

The primary objective is to build a **premium, curated rental platform** specifically for expats and digital nomads in Vietnam. The initial launch cities are **Da Nang** and **Hoi An**.

The core value proposition is to offer a **"frictionless experience"**. This means providing:
*   **High-Quality, Vetted Properties:** Every listing is personally verified to meet "Western standards."
*   **Transparency:** All pricing is clear, with no hidden fees.
*   **English-First Service:** All communication and support is in English.

The immediate and sole focus is on completing the **Phase 1: Minimum Viable Product (MVP)**, which is a functional "Curated Directory."

### 2. Technical Specifications

*   **Frontend:** A modern single-page application built with **React**, **Vite**, and **TypeScript**.
*   **Styling:** **Tailwind CSS**, primarily using `shadcn/ui` components for a consistent design system.
*   **Backend:** A serverless backend powered by **Supabase**, which includes:
    *   **Database:** PostgreSQL. All schema changes *must* be handled via migration files in `supabase/migrations/`.
    *   **Authentication:** Supabase Auth for both regular users and a special 'admin' role.
    *   **Serverless Functions:** Deno/TypeScript Edge Functions located in `supabase/functions/`.
*   **AI Integration:**
    *   **Provider:** **Google Gemini**.
    *   **Mandatory Model:** All calls to the Google AI API **MUST** use the model **`gemini-flash-lite-latest`**. Using any other model name is a critical error and will cause the system to fail. This is a strict project rule.

### 3. Critical Workflows & Business Logic

*   **AI-Powered Search:** The `supabase/functions/natural-language-search/index.ts` function is the "brain." It receives a user's plain text query and, guided by a highly specific `systemPrompt`, translates it into a structured JSON object. This JSON is then used to build a precise database query. **The prompt in this function is finely tuned and must not be altered casually.**
*   **Inquiry/Viewing Request:** The primary way a user expresses interest is by requesting a viewing.
    *   This is a **gated feature**; a user **must be logged in** to request a viewing.
    *   If not logged in, the user must be prompted to go to the `/auth` page.
    *   For logged-in users, the inquiry form should **pre-fill** their name, email, and phone number from their profile.
    *   The form must include fields for the user to select a preferred **date and time** for the viewing.
*   **Admin Notification:** A crucial part of the business logic is the immediate notification of the admin. The `ViewingRequestModal` constructs a pre-filled **WhatsApp message** and opens it in a new tab. This is a core feature and must not be broken.

### 4. Strict Rules & Constraints (Things to AVOID)

Based on our development history, the following rules are **ABSOLUTE** and must be followed without exception:

*   **NO DESIGN CHANGES:** This is the most important rule.
    *   Do not modify `className` attributes, inline `style` attributes, or any CSS files.
    *   The visual layout, colors, and structure of components, particularly `PropertyDetail.tsx` and `PropertyForm.tsx`, must match the designs specified in the `docs` folder (e.g., `propertyDetailOriginal.tsx`, `propertyFormDesign.tsx`).
    *   If a functional change requires a design change, you must stop, present the required change, and get explicit permission before proceeding.
*   **DO NOT DEVIATE FROM THE AI MODEL:** The only AI model to be used is **`gemini-flash-lite-latest`**. Do not use any other model, even if it seems like a "newer" or "safer" option.
*   **DO NOT USE DESTRUCTIVE DATABASE COMMANDS:** The command `supabase db reset` must **never** be used. The database contains valuable user and property data. All schema changes must be handled through **non-destructive `ALTER` statements** in new migration files.
*   **VERIFY DEPLOYMENTS:** Do not assume a deployment was successful just because the command finishes. After deploying a Supabase function, use `curl` or another method to send a test request to the live function to confirm it is working as expected. If a deployment command reports "No change found," do not assume the latest version is live; a forced change (like adding a comment) is required to ensure the update is pushed.
*   **DO NOT MAKE ASSUMPTIONS ABOUT THE CODEBASE:** Do not assume the location or content of files. Always **read the file first** to get its current state before proposing a change. This includes verifying component props, function signatures, and data structures.
