### **Project Architecture & Core Concepts**

This document outlines the structure and key workflows of the Vietnam Property Rental Platform.

**1. Project Overview**
The project is a modern web application designed to be a curated directory for rental properties in Vietnam, starting with cities like Da Nang and Hoi An. It leverages an AI-powered search for a natural user experience and includes a dedicated admin panel for property and inquiry management. The primary goal is to connect potential tenants with the agency/administrator.

**2. Technology Stack**
*   **Frontend:** Built with **React** (using Vite and TypeScript) and styled with **Tailwind CSS**.
*   **Backend:** Powered by **Supabase**, which provides the database, serverless functions, authentication, and file storage.
*   **AI:** Utilizes **Google's Gemini models** via serverless functions for natural language processing.

**3. Backend Architecture (Supabase)**

The Supabase backend is the central nervous system of the application.

*   **Database:** A PostgreSQL database with several key tables:
    *   `properties`: Stores all property listing details (rent, size, bedrooms, amenities, etc.).
    *   `property_images`: Manages the URLs and order of images associated with each property.
    *   `inquiries`: Captures leads from users who express interest in a property.
    *   `profiles`: Manages user roles (e.g., 'admin').

*   **Serverless Edge Functions (`supabase/functions/`):** These are critical TypeScript functions that handle complex logic.
    *   `natural-language-search`: This function receives a plain text query from the user (e.g., "2 bedroom in Hoi An with fast wifi"). It uses an AI model with a very strict prompt to convert this text into a structured JSON object. This JSON is then used to build a precise database query against the `properties` table. **The prompt in this function is finely tuned and critical for search accuracy.**
    *   `ai-chat`: As seen in `supabase/functions/ai-chat/index.ts`, this provides a more conversational "rental assistant" experience. It can answer general questions about neighborhoods, give rental advice, and can also trigger a property search. Its system prompt defines its persona and capabilities.

*   **Authentication & Storage:** Supabase handles user authentication and role-based access. Supabase Storage is used to host all property images.

**4. Frontend Architecture**

The frontend is a single-page application built in React.

*   **Pages (`src/pages/`):**
    *   `Index.tsx`: The main landing page, featuring the AI search bar (`Hero.tsx`) and the property grid (`PropertyGrid.tsx`).
    *   `PropertyDetail.tsx`: Displays the complete information for a single property.
    *   `Admin.tsx`: A protected route that serves as the dashboard for managing properties (`PropertyForm.tsx`) and inquiries (`InquiryManagement.tsx`, `AgencyInquiryManagement.tsx`).

*   **Key Components & Workflows:**
    *   **Property Search:** The user types a query into the `Hero.tsx` component, which calls the `natural-language-search` function. The results are displayed in `AIResults.tsx`.
    *   **Inquiry & Viewing Requests:** When a user wants to inquire about a property, components like `ViewingRequestModal.tsx` are used.
    *   **CRITICAL WORKFLOW - WhatsApp Notification:** As seen in `ViewingRequestModal.tsx` and `AgencyInquiryManagement.tsx`, a core business logic is to **notify the agency/admin via WhatsApp**. The frontend constructs a pre-filled WhatsApp message (`https://wa.me/...`) and opens it in a new tab. This is a direct and immediate notification mechanism that bypasses the database for the initial alert.

---

### **Rules & Guidelines for Future Development**

To ensure stability, please adhere to the following rules:

1.  **Do Not Modify AI Prompts Casually:** The system prompts within `supabase/functions/natural-language-search/index.ts` and `supabase/functions/ai-chat/index.ts` are engineered to produce specific, structured JSON outputs. Changing the wording can break the database query logic.
2.  **Respect the WhatsApp Notification Flow:** The user inquiry process triggers a direct WhatsApp message to the business. This is a key feature. Do not remove or alter this flow without explicit instruction. Note that the phone number is currently hardcoded and may be a point for future enhancement.
3.  **Manage the Database via Migrations:** All changes to the database schema (new tables, columns, or types) must be done by creating new migration files in the `supabase/migrations/` directory and applying them with `supabase db push`.
4.  **Keep Frontend and Backend in Sync:** When the database schema changes, the corresponding frontend components (`PropertyForm.tsx`, etc.) and any relevant AI function prompts must be updated to match. For example, adding a new amenity requires updating it in all three places.
