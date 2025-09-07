### Project Goal & Vision

The primary goal is to build a premium, curated rental platform for expats and digital nomads in Vietnam, starting with Da Nang and Hoi An. The core mission is to provide a "frictionless experience" by offering vetted, high-quality properties and eliminating the usual market challenges like language barriers and hidden fees.

The project is being built in phases, with the immediate focus on launching a Minimum Viable Product (MVP). The MVP's goal is to function as a "Curated Directory" to prove the business model: connecting quality apartments with tenants and generating initial revenue.

### Technical Specifications

*   **Frontend:** A modern web application built with React, Vite, and TypeScript.
*   **Styling:** Tailwind CSS with `shadcn/ui` components for a consistent design system.
*   **Backend:** A fully serverless backend powered by Supabase, which provides:
    *   **Database:** PostgreSQL
    *   **Authentication:** Supabase Auth for user and admin accounts.
    *   **Serverless Functions:** Deno-based Edge Functions for custom logic.
    *   **File Storage:** Supabase Storage for property images.
*   **AI Integrations:** Google's Gemini models (specifically `gemini-2.5-flash-lite`) are used via Edge Functions to power the natural language search.

### Progress to Date (What We Have Done)

We have made significant progress and have fixed several critical bugs, bringing the project much closer to a functional MVP.

**1. AI-Powered Search (Core of Phase 2):** The most complex feature is now largely complete and functional.

*   The **natural language search** Supabase function has been built, debugged, and deployed.
*   It correctly understands user intent, prioritizes the **city** as a strict filter, and intelligently distinguishes between filterable amenities (like "pool" or "airy") and generic keywords ("apartment").
*   The frontend (`Hero.tsx`) is correctly connected to this function, and the results are displayed on a dedicated page (`AIResults.tsx`).

**2. Database & Schema:**

*   The foundational database schema is in place.
*   We have successfully run migrations to update the database to include "Hoi An" as a valid city and a comprehensive list of specific wards for Da Nang.

**3. Admin Dashboard Foundation (MVP):**

*   The `Admin.tsx` page exists as a protected route for administrators.
*   The **Property Creation/Editing Form (`PropertyForm.tsx`)** has been significantly enhanced based on your recent requests:
    *   The currency is now correctly handled.
    *   The city selection is limited to Da Nang and Hoi An.
    *   A conditional dropdown for Da Nang and Hoi An wards has been implemented.
    *   The "status" field has been enhanced with "Available from" and a date picker.
    *   Visual feedback for image uploads has been added.
*   The **Inquiry Management** view has been created and integrated, allowing you to see incoming viewing requests.

### What Is Left to Focus On (The Path Forward)

Our immediate focus should be on completing the remaining features for the Phase 1 MVP.

**Step 1: Finalize the Admin Property Management** While the form exists, the full CRUD (Create, Read, Update, Delete) loop needs to be perfected. This includes ensuring the image upload and management (`PropertyImageManager.tsx`) is robust and that all property fields are correctly saved and edited.

**Step 2: Build the Public Property Pages** This is the most critical user-facing part of the MVP that is still missing.

*   **Create a Listings Page:** A central page that displays all "available" properties, incorporating the advanced traditional search filters (as seen in `propertySearchDesign.tsx`).
*   **Build the `PropertyDetail.tsx` Page:** Finalize the design and functionality of the individual property page to perfectly match `docs/propertyDetailOriginal.tsx`. This page is the core "product page" and must be compelling.

**Step 3: Perfect the Inquiry and Viewing Request Flow**

*   We need to ensure the `ViewingRequestModal` on the `PropertyDetail` page works flawlessly, capturing all necessary user information.
*   Confirm that these requests are correctly displayed and can be managed in the `InquiryManagement` section of the admin dashboard.

Once these three steps are complete, you will have achieved the core goal of your MVP: a fully functional, curated directory where users can browse properties and you can manage both the listings and the incoming leads. After that, we can confidently move on to the Phase 2 enhancements like tenant accounts.